import "../../../src/levels/foes";
import * as THREE from "three";
import type { V3 } from "../../../src/arena/fight";
import { CONDUCTOR, type Conductor, conductor, fanOf } from "../../../src/levels/foes/conductor";
import { ahead, type Foe, type World } from "../../../src/levels/world";
import { hex, PaintMesh, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { loft, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { darkness } from "./conductor-body";

/** What the Conductor throws, the dark that he comes and goes by, the lines that warn of him, and everything of him that is heard. */

const { tickets: TICKETS, punch: PUNCH, leaves: LEAVES, stopped: STOPPED } = CONDUCTOR;
const [EMBER, HOT, AMBER, PAPER, INK, DARK, EDGE, STAR, DUST] = ["#ff4a22", "#ff8a4a", "#ffb02e", "#ead9b8", "#3a2a30", "#0c0920", "#8d78c4", "#cfc6ec", "#aab2cc"].map(hex) as [Vec3, Vec3, Vec3, Vec3, Vec3, Vec3, Vec3, Vec3, Vec3];
const share = (x: number): number => x - Math.floor(x);
const dice = (a: number, b = 0): number => share(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const riffle = (from: number): Cue[] => [0, 1, 2, 3].map((i) => [from + i * 0.045, "clock-tick", 0.8, 1.5 + i * 0.16]);
const TIRED: readonly Cue[] = [[0.01, "clock-bell", 1.1, 0.7], [0.43, "clock-tick", 1, 0.7], [0.87, "clock-tick", 0.9, 0.6], [1.22, "boss-creak", 0.8, 1.5]];
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.01, "sight-out", 0.8, 0.6], [0.54, "step", 1, 0.8], [0.74, "step", 1.1, 0.9], [0.86, "weapon-switch", 0.9, 1.4], [0.93, "step", 1.2, 1.1]],
  emerge: [[0.01, "sight-out", 0.8, 0.6], [0.2, "slash", 0.5, 0.6], [0.66, "pursuer-step", 1.3, 1.15], [0.76, "weapon-switch", 0.9, 1.4]],
  windup: [[0.02, "boss-creak", 0.7, 1.7], ...riffle(0.38), [0.62, "weapon-switch", 1.4, 1.3]],
  throw: [[0.05, "slash", 1.5, 1.25], [0.12, "step", 1.2, 0.8]],
  deal: [...riffle(0.52), [0.7, "weapon-switch", 0.8, 1.5], [0.86, "step", 0.8, 1]],
  raise: [[0.02, "boss-creak", 1.2, 1.25], [0.3, "boss-creak", 1, 1.6], [0.5, "weapon-switch", 1.5, 0.75]],
  punch: [[0.02, "slash", 1.3, 0.7], [PUNCH.hits, "boss-snap", 1.5, 1.1], [PUNCH.hits, "teeth-bite", 1.6, 0.8]],
  pull: [[0.12, "boss-creak", 1, 1.4], [0.42, "boss-creak", 1.1, 1.55], [0.6, "boss-snap", 0.9, 1.5], [0.86, "step", 0.9, 0.9], [1.17, "teeth-bite", 0.7, 1.3]],
  leave: [[0.1, "sight-in", 0.7, 0.6], [0.45, "step", 1, 0.8], [0.61, "step", 0.8, 0.7], [0.98, "clock-tick", 0.9, 0.5]],
  sink: [[0.03, "sight-in", 0.7, 0.6], [0.36, "step", 1.1, 1.1], [0.46, "slash", 0.6, 0.5], [0.94, "clock-tick", 0.9, 0.5]],
  "windup stopped": TIRED,
  "raise stopped": TIRED,
  stagger: [[0.01, "clock-tick", 1.2, 0.6], [0.24, "pursuer-step", 0.8, 1.3], [0.66, "step", 0.8, 0.9]],
};
const STRIDE = 1.62;
const ASIDE = 0.62;

/** A ticket, flat, 42 cm from its tail to the edge that cuts. */
function ticketMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const outline: readonly (readonly [number, number])[] = [[-0.1, -0.2], [-0.115, 0], [-0.1, 0.17], [0, 0.22], [0.1, 0.17], [0.115, 0], [0.1, -0.2], [0, -0.165]];
  const at = (k: number, y: number): Vec3[] => outline.map(([x, z]): Vec3 => [x * k, y, z * k]);
  loft(mesh, [at(0.72, -0.012), at(1, -0.004), at(1, 0.004), at(0.72, 0.012)], (r, i) => (r === 1 || (i > 0 && i < 5) ? { color: i % 2 ? EMBER : HOT, glow: 1.7 } : { color: scale(PAPER, 0.85 + 0.2 * dice(r, i)) }), "both");
  return mesh;
}
/** The dark, 1 m wide and high, standing on its lower edge: torn at the rim, a few cold stars far inside. It glows, blackly: so no light of the sky falls on it. */
function darkMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const count = 22;
  const rim = (k: number, z: number, own: number): Vec3[] => Array.from({ length: count }, (_, i): Vec3 => {
    const a = (i / count) * Math.PI * 2;
    const far = 0.5 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) ** 0.8;
    const r = far * k * (1 - 0.07 * own * dice(i, 3));
    return [Math.sin(a) * r, 0.5 - Math.cos(a) * r, z];
  });
  loft(mesh, [rim(1, -0.012, 1), rim(1, 0, 1), rim(0.93, 0.006, 0.6)], (r, i) => (r === 1 ? { color: scale(EDGE, 0.65 + 0.5 * dice(i, 7)) } : { color: DARK, glow: 0.6 }), "both");
  for (let i = 0; i < 16; i++) {
    const [x, y, s] = [(dice(i, 1) - 0.5) * 0.74, 0.12 + dice(i, 2) * 0.76, 0.005 + 0.007 * dice(i, 4)];
    loft(mesh, [[[x - s * 2, y, 0.008], [x, y - s, 0.008], [x + s * 2, y, 0.008], [x, y + s, 0.008]]], () => ({ color: scale(STAR, 0.6 + 0.4 * dice(i, 6)) }), "last");
  }
  return mesh;
}

interface Heard { act: string; t: number; feet: number; ticks: number }

export const effects: Effects = (kit) => {
  const { quick, burst, sound, shake } = kit;
  const [tickets, darks] = [kit.thing(ticketMesh(), 24), kit.thing(darkMesh(), 6)];
  const [place, turn, spin, size, pos] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const heard = new Map<number, Heard>();

  const listen = (foe: Foe, act: string, t: number | null, dt: number, dream: number): number => {
    const last = heard.get(foe.id);
    const same = last?.act === act;
    const from = same ? last.t : -1e-3;
    const now = t ?? Math.max(0, from) + dt;
    // After a punch that hit he begins in the middle of his pulling.
    const since = !same && now > 0.1 ? now - dt : from;
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (since < when && now >= when) sound(name, foe, loud, pace);
    if (act === "punch" && since < 0.2 && now >= 0.2 && !foe.struck) {
      const hole = ahead(foe, 1.31, 0.18, 0.05);
      burst([hole.x, hole.y, hole.z], 12, DUST, 3.4, 0.08);
      sound("stone", hole, 1.2, 0.8);
    }
    if (act === "pull" && since < 0.6 && now >= 0.6 && !foe.struck) {
      const hole = ahead(foe, 1.28, 0.18, 0.05);
      burst([hole.x, hole.y, hole.z], 7, DUST, 2.4, 0.07);
    }
    const feet = act === "walk" ? Math.floor((foe.way / STRIDE) * 2) : act === "sidewalk" ? Math.floor((now * 2.2) / ASIDE) : 0;
    if (same && feet !== last.feet) sound("step", foe, act === "walk" ? 0.9 : 0.55, 0.85 + 0.1 * (feet % 2));
    // His watch is heard as long as it goes.
    const ticks = act.endsWith("stopped") ? -1 : Math.floor(dream * 2);
    if (ticks >= 0 && last && last.ticks !== ticks) sound("clock-tick", foe, 0.3, ticks % 2 ? 1 : 1.12);
    heard.set(foe.id, { act, t: now, feet, ticks });
    return now;
  };

  /** Where he stood when a blow began: the marks do not move with him. */
  const stood = new Map<number, { x: number; y: number; z: number; heading: number }>();
  /** The way of what is about to come, as long as it can still be left: up to the very step in which it hurts. */
  const lines = (foe: Foe, act: string, t: number, clock: number): void => {
    if (act === "windup" || act === "raise") stood.set(foe.id, { x: foe.x, y: foe.y, z: foe.z, heading: foe.heading });
    const from = stood.get(foe.id);
    if (!from) return;
    const on = (forth: number, aside: number, heading = from.heading): V3 => {
      const at = ahead({ ...from, heading }, forth, aside, 0.035);
      return [at.x, at.y, at.z];
    };
    const burns = 1.4 + 0.35 * Math.sin(clock * 40);
    if ((act === "windup" && t > 0.3) || (act === "throw" && t < TICKETS.leaves)) {
      // Thin while he still aims; then they stay where they are, and burn.
      const locked = act === "throw" || t >= TICKETS.windup * CONDUCTOR.aims;
      const near = act === "throw" ? 1 : smooth(0.3, TICKETS.windup, t);
      const long = act === "throw" ? TICKETS.near : 1 + (TICKETS.near - 1) * smooth(0.3, 0.62, t);
      const head = 1 + (long - 1) * near;
      for (const way of fanOf(from.heading)) {
        for (let far = 1; far < long; far += 1.15) quick.beam(on(far, 0, way), on(Math.min(long, far + 0.85), 0, way), locked ? 0.09 : 0.045, EMBER, (locked ? burns : 0.9) * (1 - 0.35 * (far / TICKETS.near)));
        if (locked) for (const side of [-0.17, 0.17]) quick.beam(on(head, side, way), on(head + 0.3, 0, way), 0.07, EMBER, 1.7);
      }
    }
    if ((act === "raise" && t > 0.18) || (act === "punch" && t < PUNCH.hits)) {
      const near = act === "punch" ? 1 : smooth(0.18, PUNCH.windup, t);
      // In the punch he goes this far himself.
      const far = PUNCH.reach + PUNCH.speed * PUNCH.hits;
      const glow = act === "punch" || t >= PUNCH.windup * CONDUCTOR.aims ? burns : 0.9;
      for (const side of [-1, 1]) {
        quick.beam(on(0.5, side * PUNCH.wide), on(0.5 + (far - 0.5) * near, side * PUNCH.wide), 0.07, EMBER, glow);
        // Two jaws that will meet in the middle.
        quick.beam(on(far, side * PUNCH.wide), on(far + 0.1, side * PUNCH.wide * (1 - near)), 0.11, EMBER, glow);
      }
    }
  };

  const dark = (foe: Foe<Conductor>, act: string, t: number, eye: V3): void => {
    if (act !== "leave" && act !== "rise" && act !== "sink" && act !== "emerge") return;
    const open = darkness(act, t);
    if (open < 0.02) return;
    if (foe.own.hatch) {
      const front = ahead(foe, 0.72, 0, 0.022);
      place.compose(pos.set(front.x, front.y, front.z), spin.setFromEuler(turn.set(-Math.PI / 2, foe.heading, 0)), size.set(1.44 * open, 1.44, 1));
    } else {
      const behind = ahead(foe, -1.04, 0, 0.01);
      // It has no back, and never stands between him and the camera.
      if ((eye[0] - behind.x) * Math.sin(foe.heading) + (eye[2] - behind.z) * Math.cos(foe.heading) < 0) return;
      place.compose(pos.set(behind.x, behind.y, behind.z), spin.setFromEuler(turn.set(0, foe.heading, 0)), size.set(1.25 * open, 2.5 * (0.7 + 0.3 * open), 1));
    }
    darks.put(place);
  };

  /** Twelve minutes round his watch: they go out one by one until his time runs on. */
  const minutes = (foe: Foe<Conductor>, left: number, clock: number): void => {
    // Before him, where his watch hangs in the posture in which he was stopped.
    const at = ahead(foe, 0.6, foe.own.does === "punch" ? -0.06 : -0.15, foe.own.does === "punch" ? 1.38 : 1.34);
    const [c, s] = [Math.cos(foe.heading), Math.sin(foe.heading)];
    const lit = Math.ceil((left / STOPPED) * 12);
    for (let i = 0; i < lit; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 0.32 + 0.012 * Math.sin(clock * 9);
      const [x, y] = [-Math.sin(a) * r, Math.cos(a) * r];
      quick.box([at.x + c * x, at.y + y, at.z - s * x], [0.03, i % 3 ? 0.07 : 0.11, 0.025], AMBER, 1.6, [0, foe.heading, a]);
    }
  };

  return {
    draws: ["ticket"],
    show({ w, k, eye, clock, dream, dt }) {
      tickets.clear();
      darks.clear();
      for (const id of heard.keys()) if (!w.foes.some((foe) => foe.id === id)) {
        heard.delete(id);
        stood.delete(id);
      }
      for (const bolt of w.bolts) {
        if (bolt.kind !== "ticket") continue;
        const at: V3 = [bolt.was.x + (bolt.x - bolt.was.x) * k, bolt.was.y + (bolt.y - bolt.was.y) * k, bolt.was.z + (bolt.z - bolt.was.z) * k];
        const way = Math.atan2(bolt.vx, bolt.vz);
        place.compose(pos.set(...at), spin.setFromEuler(turn.set(0.12, way + bolt.t * 26 + bolt.id, 0.1 * Math.sin(bolt.t * 13 + bolt.id))), size.setScalar(1.15 * smooth(-0.05, 0.05, bolt.t)));
        tickets.put(place);
        const fast = Math.hypot(bolt.vx, bolt.vy, bolt.vz) || 1;
        const long = Math.min(0.9, bolt.t * fast * 0.6);
        for (const [i, side] of [-0.13, 0.13].entries()) {
          const [x, z] = [at[0] + Math.cos(way) * side, at[2] - Math.sin(way) * side];
          const far = long * (i ? 1 : 0.7);
          quick.beam([x, at[1], z], [x - (bolt.vx / fast) * far, at[1] - (bolt.vy / fast) * far, z - (bolt.vz / fast) * far], 0.022, HOT, 0.9);
        }
      }
      for (const one of w.foes) {
        if (one.who !== "conductor") continue;
        const foe = one as Foe<Conductor>;
        const { act, t } = conductor.doing(foe, w);
        const now = listen(foe, act, t, dt, dream);
        lines(foe, act, now, clock);
        dark(foe, act, now, eye);
        if (foe.own.stopped > 0) minutes(foe, foe.own.stopped, clock);
        if (act === "leave" && now > 0.3 && now < LEAVES.gone && Math.random() < 0.3) {
          const at = ahead(foe, -1, (Math.random() - 0.5) * 1.1, Math.random() * 2);
          burst([at.x, at.y, at.z], 1, EDGE, 0.8, 0.05, 0);
        }
      }
      tickets.show();
      darks.show();
    },
    happen(event, w: World) {
      if (event.kind === "bolt" && event.bolt === "ticket") {
        if (event.what === "thrown") return true;
        burst([event.x, event.y, event.z], 6, PAPER, 2.6, 0.07, 3);
        burst([event.x, event.y, event.z], 3, EMBER, 3.2, 0.05);
        sound("stone", event, 0.55, 1.6);
        return true;
      }
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "conductor";
      if (event.kind === "attack" && event.who === "conductor") {
        burst([event.x, event.y, event.z], 5, HOT, 3.4, 0.05);
        shake(w.foes.some(({ id, struck }) => id === event.id && struck) ? 0.9 : 0.4);
        return true;
      }
      if (event.kind !== "own" || !event.what.startsWith("conductor ")) return false;
      if (event.what === "conductor stops") {
        sound("weak", event, 1.2, 0.8);
        burst([event.x, event.y, event.z], 16, AMBER, 4, 0.06);
        burst([event.x, event.y, event.z], 5, INK, 2.4, 0.05);
      }
      return true;
    },
  };
};
