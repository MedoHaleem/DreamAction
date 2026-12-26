import * as THREE from "three";
import type { V3 } from "../../../src/arena/fight";
import { paceOf } from "../../../src/arena/spells";
import { along, BLISTER, type BlisterOwn, blister, bodyNow } from "../../../src/levels/foes/blister";
import { ahead, type Foe, smooth, type World, type Zone } from "../../../src/levels/world";
import { hex, PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { loft, type Part, ring } from "../../arena/creatures/rig";
import { createThing, type Effects } from "../things";
import { C, dome, HIGH, pack } from "./blister-shape";

/** What the Blister spits, loses and leaves in him, and how it sounds: needles on tiles, pills in foil, and glass. */

/** The world it is in, and which moment of it the last picture showed: its body looks up there how it is bent, and says where the point of its needle is, in its own metres. */
export const stage: { w: World | null; k: number; time: number; dream: number; pace: number; readonly points: Map<number, V3> } = { w: null, k: 0, time: 0, dream: 0, pace: 1, points: new Map() };

const EMBER = hex("#ff4a22");
const DARK = hex("#7a2a18");
const POWDER = hex("#e6d3c6");

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const RATTLES = "teeth-chatter";

const CUES: Readonly<Record<string, readonly Cue[]>> = {
  idle: [[1.9, "clock-tick", 0.6, 1.5], [2.07, "clock-tick", 0.6, 1.4], [2.24, "clock-tick", 0.6, 1.5], [2.58, "clock-tick", 0.8, 1.2]],
  rise: [[0.02, "stone", 0.7, 0.6], [0.2, "boss-creak", 0.7, 1.6], [0.45, "boss-creak", 0.6, 1.9], [0.92, RATTLES, 1.2, 1.5]],
  windup: [[0.04, "boss-creak", 0.8, 1.5], [0.42, "empty", 1.2, 0.7], [0.5, "windup", 1.2, 1.2], [0.52, RATTLES, 1, 1.2], [0.64, "reload", 0.8, 1.5]],
  rest: [[0.05, "empty", 0.8, 0.9], [0.32, RATTLES, 0.5, 1.6], [0.62, RATTLES, 0.4, 1.6]],
  arch: [[0.02, RATTLES, 1.1, 1], [0.18, "windup", 1.3, 0.85], [0.2, "boss-creak", 1.1, 1.2], [0.46, "clock-tick", 1.2, 0.8], [0.6, "clock-tick", 1.2, 0.9]],
  sting: [[0.01, "slash", 1.4, 0.75]],
  stuck: [[0.05, "boss-creak", 0.9, 1.7], [0.42, "boss-creak", 0.9, 1.9], [0.76, "boss-creak", 1, 1.5], [1.0, "boss-snap", 1, 1.2], [1.25, RATTLES, 0.7, 1.4]],
  pulls: [[0.08, "slash", 0.8, 1.4], [0.5, RATTLES, 0.7, 1.4]],
  flinch: [[0.01, "boss-creak", 0.7, 2.1]],
  stagger: [[0.01, "stone", 1, 1.5], [0.05, "empty", 0.8, 0.6], [0.3, "step", 1, 0.7], [0.35, RATTLES, 1, 1.1]],
};

/** A pill as it flies: a red tablet with a hot seam round its middle. */
function thePill(): Part[] {
  const [red, hot] = [new PaintMesh(), new PaintMesh()];
  const row = (y: number, r: number): ReturnType<typeof ring> => ring([0, y, 0], r, r, 10);
  loft(red, [row(-0.075, 0.075), row(-0.06, 0.105), row(-0.016, 0.115)], (r, i) => ({ color: r === 0 || i % 3 === 0 ? C.pillDark : C.pill, id: 3, map: 201 }), "first");
  loft(red, [row(0.016, 0.115), row(0.06, 0.105), row(0.075, 0.075)], (r, i) => ({ color: r === 2 || i % 4 === 0 ? C.pillLight : C.pill, id: 4, map: 201 }), "last");
  loft(hot, [row(-0.017, 0.11), row(0.017, 0.11)], { color: EMBER, id: 5, map: 201, glow: 2.2 }, "none");
  return [{ bone: "all", mesh: red }, { bone: "all", mesh: hot }];
}
const together = (parts: readonly Part[]): PaintMesh => {
  const mesh = new PaintMesh();
  for (const part of parts) mesh.take(part.mesh);
  return mesh;
};
/** Around their own middles, so that they can tumble. */
function lostPack(): PaintMesh {
  const mesh = new PaintMesh();
  pack(mesh, 0, 9, 0);
  return mesh;
}
function lostDome(): PaintMesh {
  const mesh = new PaintMesh();
  dome(mesh, 0, -0.012, 0, 3);
  return mesh;
}

/** A lump of powder, white with a little of the red in it. */
function lump(): PaintMesh {
  const mesh = new PaintMesh();
  loft(mesh, ([[-0.13, 0.07], [-0.05, 0.15], [0.06, 0.145], [0.13, 0.07]] as const).map(([y, r], i) => ring([0, y, 0], r, r, 7, i * 0.45)), (r, i) => (
    { color: (r * 3 + i) % 5 === 0 ? hex("#d98f80") : (r + i) % 3 === 0 ? hex("#c7aea4") : POWDER, id: 9, map: 201, glow: 0.75 }
  ));
  return mesh;
}

interface Piece {
  what: "pack" | "dome";
  at: [number, number, number];
  v: [number, number, number];
  turn: [number, number, number];
  spin: [number, number, number];
  floor: number;
  t: number;
  lasts: number;
}
interface Puff {
  at: V3;
  t: number;
}
interface Heard {
  act: string;
  t: number;
  tread: number;
}

export const effects: Effects = ({ view, quick, burst, sound, shake }) => {
  const pills = createThing(view, together(thePill()), 24);
  const packs = createThing(view, lostPack(), 10);
  const domes = createThing(view, lostDome(), 48);
  const clouds = createThing(view, lump(), 72);
  const things = [pills, packs, domes, clouds];
  const heard = new Map<number, Heard>();
  /** Where the points of their needles were in the last pictures. */
  const trails = new Map<number, V3[]>();
  let pieces: Piece[] = [];
  let puffs: Puff[] = [];
  const [place, turn, spin, where, size] = [new THREE.Matrix4(), new THREE.Euler(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const any = (much: number): number => (Math.random() * 2 - 1) * much;

  const listen = (foe: Foe<BlisterOwn>, act: string, t: number | null, dt: number, dream: number): void => {
    const last = heard.get(foe.id);
    const from = last?.act === act ? last.t : -1e-3;
    const now = t ?? (act === "idle" ? (dream + foe.id * 0.37 * 4.4) % 4.4 : Math.max(0, from) + dt);
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (from < when && now >= when && now - when < 0.2) sound(name, foe, loud, pace);
    const tread = Math.floor(foe.own.gait * 2);
    if (last && tread !== last.tread && foe.mood === "chase") sound("clock-tick", foe, 0.4, 1.35 + (tread % 5) * 0.06);
    if (act === "run" && last && Math.floor(now / 0.3) !== Math.floor(from / 0.3)) sound(RATTLES, foe, 0.7, 1.5);
    heard.set(foe.id, { act, t: now, tread });
  };

  const throwPieces = (at: V3, floor: number, count: number, whole: boolean, away: number): void => {
    if (whole) pieces.push({ what: "pack", at: [...at], v: [Math.sin(away) * 2.4 + any(0.6), 3.6, Math.cos(away) * 2.4 + any(0.6)], turn: [0, away, 0], spin: [any(5) + 9, any(4), any(7)], floor, t: 0, lasts: 4.5 });
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const fast = 1.2 + Math.random() * 2.2;
      pieces.push({ what: "dome", at: [at[0] + any(0.1), at[1] + 0.05, at[2] + any(0.1)], v: [Math.sin(a) * fast, 2 + Math.random() * 2.4, Math.cos(a) * fast], turn: [any(3), any(3), any(3)], spin: [any(14), any(14), any(14)], floor, t: 0, lasts: 3 + Math.random() * 1.5 });
    }
    if (pieces.length > 56) pieces.splice(0, pieces.length - 56);
  };
  const movePieces = (dt: number): void => {
    for (const one of pieces) {
      one.t += dt;
      const low = one.floor + (one.what === "pack" ? 0.045 : 0.014);
      if (one.at[1] > low || one.v[1] > 0) {
        one.v[1] -= 12 * dt;
        for (let i = 0; i < 3; i++) [one.at[i], one.turn[i]] = [one.at[i]! + one.v[i]! * dt, one.turn[i]! + one.spin[i]! * dt];
        if (one.at[1] < low) {
          one.at[1] = low;
          const stays = Math.abs(one.v[1]) < 1.1;
          one.v = [one.v[0] * 0.45, stays ? 0 : -one.v[1] * 0.36, one.v[2] * 0.45];
          one.spin = stays ? [0, 0, 0] : [one.spin[0] * 0.5, one.spin[1] * 0.6, one.spin[2] * 0.5];
          if (one.what === "pack" && !stays) sound("empty", { x: one.at[0], y: one.at[1], z: one.at[2] }, 0.7, 0.8);
        }
      }
      // What lies still lies flat, on its back or on its belly.
      if (one.at[1] <= low + 0.02) for (const i of [0, 2] as const) one.turn[i] += (Math.round(one.turn[i] / Math.PI) * Math.PI - one.turn[i]) * Math.min(1, dt * 14);
    }
    pieces = pieces.filter(({ t, lasts }) => t < lasts);
  };
  const showPieces = (): void => {
    for (const one of pieces) {
      const left = smooth(0, 0.5, one.lasts - one.t);
      place.compose(where.set(...one.at), spin.setFromEuler(turn.set(one.turn[0], one.turn[1], one.turn[2], "YXZ")), size.setScalar(Math.max(0.01, left)));
      (one.what === "pack" ? packs : domes).put(place);
    }
  };

  /** Before it spits, an ember ring opens round its mouth and sparks are drawn into it: this is seen from afar when the bottle is small. */
  const drawIn = (foe: Foe<BlisterOwn>, w: World, k: number, t: number): void => {
    const { head } = bodyNow(foe, w);
    const now = { heading: foe.heading, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.y, z: foe.was.z + (foe.z - foe.was.z) * k };
    const [cos, sin] = [Math.cos(head.yaw), Math.sin(head.yaw)];
    const mouth = (r: number, a: number, before: number): V3 => {
      const [left, up, forth] = along(head, -0.43 - before);
      const [out, high] = [Math.sin(a) * r, Math.cos(a) * r];
      const { x, y, z } = ahead(now, forth - sin * out + cos * Math.sin(head.pitch) * high, left + cos * out + sin * Math.sin(head.pitch) * high, up + Math.cos(head.pitch) * high);
      return [x, y, z];
    };
    const grows = smooth(0.48, 0.86, t);
    // It draws together again on the last frames: that is the moment to go.
    const r = (0.09 + 0.15 * grows) * (1 - 0.45 * smooth(0.87, 0.95, t));
    const wide = 0.014 + 0.022 * grows;
    for (let i = 0; i < 12; i++) quick.beam(mouth(r, (i / 12) * Math.PI * 2 + t * 3, 0.03), mouth(r, ((i + 1.15) / 12) * Math.PI * 2 + t * 3, 0.03), wide, EMBER, 1.6 + grows);
    for (let i = 0; i < 7; i++) {
      const goes = (t * 3.1 + i * 0.37) % 1;
      const far = 0.5 * (1 - goes) ** 1.4;
      const a = i * 2.4 + goes * 1.8;
      quick.beam(mouth(far + 0.05, a, 0.03 + far * 0.7), mouth(far * 0.8 + 0.03, a + 0.2, 0.03 + far * 0.5), 0.012 + 0.014 * goes, EMBER, 1.8 * grows);
    }
  };
  /** A pill on the floor: its circle fills as its second runs out, and it swells and jumps about. */
  const showPill = (zone: Zone, dream: number): void => {
    const k = Math.min(1, zone.t / zone.warn);
    if (zone.t >= zone.warn) return;
    const [r, y] = [zone.r ?? 1, zone.y + 0.025];
    const beats = 0.5 + 0.5 * Math.sin(38 * k * k + 6 * k);
    quick.hoop([zone.x, y, zone.z], r, 0.075, EMBER, 1 + k + beats * 0.5, 26);
    quick.hoop([zone.x, y, zone.z], Math.max(0.08, r * k * 0.93), 0.05 + 0.07 * k, k > 0.75 ? EMBER : DARK, 0.8 + k * 1.2, 18);
    const shiver = 0.02 * k * k;
    const wide = (1 + 0.55 * k * k + 0.12 * beats * k) * 1.05;
    place.compose(
      where.set(zone.x + shiver * Math.sin(dream * 71), zone.y + 0.075 * wide + 0.05 * k * Math.abs(Math.sin(dream * 23)), zone.z + shiver * Math.cos(dream * 63)),
      spin.setFromEuler(turn.set(0.25 * k * Math.sin(dream * 47), zone.id + k * 2, 0.25 * k * Math.cos(dream * 41), "YXZ")), size.setScalar(wide),
    );
    pills.put(place, k > 0.7 ? beats * 0.5 : 0);
  };
  const showPuff = ({ at: [x, y, z], t }: Puff): void => {
    const [goes, far] = [1 - smooth(0.1, 0.42, t), BLISTER.pill.r * (0.35 + 0.72 * smooth(0, 0.16, t))];
    if (t < 0.2) quick.hoop([x, y + 0.03, z], far, 0.16 * (1 - t / 0.2) + 0.02, EMBER, 2.4, 22);
    // Powder: it shoots out low, rises and shrinks away.
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4 + x * 7;
      const out = far * (0.25 + 0.6 * ((i * 0.37) % 1));
      const wide = (0.75 + 0.6 * ((i * 0.61) % 1)) * goes * smooth(-0.05, 0.08, t);
      if (wide < 0.02) continue;
      place.compose(where.set(x + Math.sin(a) * out, y + 0.06 + t * (0.9 + (i % 3) * 0.7), z + Math.cos(a) * out), spin.setFromEuler(turn.set(i, a + t * 3, i * 2)), size.set(wide, wide * 0.8, wide));
      clouds.put(place);
    }
  };

  return {
    draws: ["pill"],
    show({ w, k, dream, dt, hero }) {
      // Not every step is drawn, nor every picture a step.
      const gone = stage.w === w ? Math.min(1, Math.max(0, dream - stage.time)) : dt;
      Object.assign(stage, { w, k, time: dream, dream: w.dream, pace: paceOf(w) });
      for (const thing of things) thing.clear();
      const mine = w.foes.filter(({ who }) => who === "blister") as Foe<BlisterOwn>[];
      for (const id of heard.keys()) if (!mine.some((foe) => foe.id === id)) {
        heard.delete(id);
        trails.delete(id);
        stage.points.delete(id);
      }
      for (const foe of mine) {
        const { act, t } = blister.doing(foe, w);
        listen(foe, act, t, dt, dream);
        const strikes = act === "sting" && t !== null && t < 0.24;
        const waits = act === "arch" && t !== null && t > 0.4;
        if (strikes || waits) {
          const [left, up, forth] = stage.points.get(foe.id) ?? bodyNow(foe, w).tip;
          const { x, y, z } = ahead({ heading: foe.heading, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.y, z: foe.was.z + (foe.z - foe.was.z) * k }, forth, left, up);
          if (waits) {
            // A drop hangs on its point, and glints.
            const glint = 0.05 + 0.07 * smooth(0.4, 0.55, t) * (0.7 + 0.3 * Math.sin(t * 60));
            quick.box([x, y, z], [glint * 3, 0.018, 0.018], EMBER, 2.6, [0, foe.heading, 0.6]);
            quick.box([x, y, z], [0.018, glint * 3, 0.018], EMBER, 2.6, [0, foe.heading, 0.6]);
          } else {
            const trail = trails.get(foe.id) ?? [];
            trail.push([x, y, z]);
            trails.set(foe.id, trail);
            trail.forEach((p, i) => i && quick.beam(trail[i - 1]!, p, 0.07 * (i / trail.length), EMBER, 2.2));
          }
        } else trails.delete(foe.id);
        if (act === "windup" && t !== null && t > 0.48) drawIn(foe, w, k, t);
        if (foe.own.poison > 0) {
          // It drips off him as long as it makes him slow.
          for (let i = 0; i < 7; i++) {
            const falls = (dream * 1.6 + i * 0.37) % 1;
            const a = i * 0.9 + 0.4;
            quick.box([hero.x + Math.sin(a) * 0.3, hero.y + 1.15 * (1 - falls * falls), hero.z + Math.cos(a) * 0.3], [0.03, 0.07 + 0.08 * falls, 0.03], EMBER, 1.6);
          }
          quick.hoop([hero.x, hero.y + 0.03, hero.z], 0.36, 0.05, DARK, 0.9, 12, 0, (Math.PI * 2 * foe.own.poison) / BLISTER.poison.seconds);
        }
      }
      for (const { kind, was, x, y, z, t, id } of w.bolts) {
        if (kind !== "pill") continue;
        const at: V3 = [was.x + (x - was.x) * k, was.y + (y - was.y) * k, was.z + (z - was.z) * k];
        place.compose(where.set(...at), spin.setFromEuler(turn.set(t * 11 + id, id, t * 7)), size.setScalar(1.05));
        pills.put(place);
        quick.beam([at[0] - (x - was.x) * 5, at[1] - (y - was.y) * 5, at[2] - (z - was.z) * 5], at, 0.05, EMBER, 1.6);
      }
      for (const zone of w.zones) if (zone.kind === "pill") showPill(zone, dream);
      for (let left = gone; left > 0; left -= 1 / 60) movePieces(Math.min(left, 1 / 60));
      showPieces();
      for (const puff of puffs) {
        puff.t += gone;
        showPuff(puff);
      }
      puffs = puffs.filter(({ t }) => t < 0.45);
      for (const thing of things) thing.show();
    },
    happen(event, w) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "blister";
      if (event.kind === "bolt" && event.bolt === "pill") {
        if (event.what === "thrown") {
          sound("boss-snap", event, 0.9, 1.5);
          burst([event.x, event.y, event.z], 5, EMBER, 2.4, 0.05);
        } else sound("stone", event, 0.8, 1.6);
        return true;
      }
      if (event.kind === "zone" && event.zone === "pill") {
        sound("boss-land", event, 0.9, 1.5);
        sound("crescent-shot", event, 0.35, 0.8);
        puffs.push({ at: [event.x, event.y, event.z], t: 0 });
        burst([event.x, event.y + 0.1, event.z], 12, EMBER, 4.6, 0.07);
        shake(0.35);
        return true;
      }
      if (event.kind === "attack" && event.who === "blister") {
        // Its needle: into him, or into the floor.
        const foe = w.foes.find(({ id }) => id === event.id) as Foe<BlisterOwn> | undefined;
        sound(foe?.own.got ? "teeth-bite" : "stone", event, 1.5, foe?.own.got ? 1.3 : 0.8);
        sound("boss-snap", event, 1, 0.9);
        burst([event.x, Math.max(event.y, w.hero.y + 0.04), event.z], foe?.own.got ? 8 : 12, foe?.own.got ? EMBER : POWDER, 3.4, 0.06);
        shake(0.45);
        return true;
      }
      if (event.kind === "own" && event.what === "blister-holds") {
        // Thick glass: it rings and throws a little of itself off.
        sound("empty", event, 0.8, 1.6);
        burst([event.x, event.y, event.z], 3, C.brownLight, 2.6, 0.035);
        return true;
      }
      if (event.kind === "own" && event.what === "blister-bursts") {
        const at: V3 = [event.x, event.y, event.z];
        const { hero } = w;
        throwPieces(at, hero.y, 4, true, Math.atan2(event.x - hero.x, event.z - hero.z));
        burst(at, 12, C.foilLight, 3.8, 0.055, 6);
        sound("boss-snap", event, 1.3, 1);
        sound(RATTLES, event, 1.2, 1.6);
        return true;
      }
      if (event.kind === "fall" && event.who === "blister") {
        throwPieces([event.x, event.y + HIGH * 0.5, event.z], event.y, 6, false, 0);
        sound("stone", event, 1.2, 1.7);
        sound(RATTLES, event, 1.2, 0.9);
      }
      return false;
    },
  };
};
