import { Matrix4, Quaternion, Vector3 } from "three";
import "../../../src/levels/foes";
import { type Porter, porter, RAM, ramOf } from "../../../src/levels/foes/porter";
import { CASE_KINDS, LUGGAGE } from "../../../src/levels/foes/porter-cases";
import { CASES, PORTER } from "../../../src/levels/foes/porter-stance";
import type { Foe } from "../../../src/levels/world";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { createActs, type Cues } from "../cues";
import type { Effects } from "../things";
import { GAITS } from "./porter-acts";
import { loneCase } from "./porter-case";
import { lane } from "./terror-kit";

/** What the Porter throws, where it will land, what lies about afterwards, and what all of it sounds like. */

const [EMBER, DUST, LEATHER, LINEN, BRASS] = [hex("#ff4a22"), hex("#9aa0b4"), hex("#8d5232"), hex("#c9c2b4"), hex("#c29a45")];
const { flies: FLIES, lies: LIES, lands: LANDS } = CASE_KINDS;
const { leaves: LEAVES } = PORTER;

const CUES: Cues = {
  idle: [[3.42, "boss-creak", 0.6, 1.1], [3.62, "strike", 0.35, 0.8]], guard: [[1.4, "boss-creak", 0.35, 1.25]],
  rise: [[0, "boss-creak", 1, 0.7], [0.5, "boss-creak", 0.8, 1], [0.86, "pursuer-slam", 0.7, 1.15]],
  heave: [[0.02, "windup", 1, 0.8], [0.2, "strike", 0.7, 0.8], [0.4, "boss-creak", 1.1, 0.9], [0.52, "clock-bell", 0.35, 1.5], [0.8, "boss-creak", 0.8, 1.25]],
  toss: [[LEAVES - 0.05, "slash", 1.1, 0.6]], rest: [[0.12, "pursuer-step", 0.8, 0.9], [0.5, "sleeper-gasp", 0.4, 0.7]],
  windup: [[0.02, "windup", 1.1, 0.7], [0.4, "strike", 1, 0.6], [0.54, "slash", 0.4, 0.5], [0.72, "slash", 0.5, 0.5]],
  ram: [[0, "pursuer-charge", 1.1, 0.95]], spent: [[0.12, "pursuer-step", 1, 0.8], [0.5, "sleeper-gasp", 0.5, 0.65], [0.55, "boss-creak", 0.6, 1.2]],
  crash: [[0.3, "boss-creak", 1, 1.1], [0.7, "boss-creak", 0.7, 1.35], [1.15, "strike", 0.4, 0.8]],
  buried: [[0.34, "pursuer-slam", 1.2, 0.8], [0.4, "strike", 1, 0.7], [0.48, "stone", 0.9, 0.8], [0.62, "strike", 0.7, 0.9], [1.3, "boss-creak", 0.7, 0.8], [1.8, "windup", 1, 0.7]],
  stagger: [[0.05, "boss-creak", 1, 1.1], [0.2, "pursuer-step", 0.8, 0.9]],
};

export const effects: Effects = (kit) => {
  const { quick, burst, sound, shake } = kit;
  const made = CASES.map((_, i) => kit.thing(loneCase(i), 8));
  const hears = createActs<{ steps: number }>(sound, CUES);
  /** Those that lay there in the last picture: whatever is not there any more has burst. */
  let lay = new Map<number, { x: number; y: number; z: number }>();
  const [m, q, spin, up, across] = [new Matrix4(), new Quaternion(), new Quaternion(), new Vector3(0, 1, 0), new Vector3(1, 0, 0)];
  const which = (kind: string): number => Number(kind.slice(-1));
  const put = (i: number, x: number, y: number, z: number, heading: number, pitch: number, size = 1): void => {
    q.setFromAxisAngle(up, heading).multiply(spin.setFromAxisAngle(across, pitch));
    made[i]!.put(m.compose(new Vector3(x, y, z), q, new Vector3(size, size, size)));
  };
  interface Scrap { at: [number, number, number]; v: [number, number, number]; floor: number; size: [number, number, number]; color: typeof LINEN; t: number; lasts: number; spin: number }
  const scraps: Scrap[] = [];
  const any = (from: number, to: number): number => from + Math.random() * (to - from);
  /** Leather, brass, and what people take along on a journey. */
  const spills = (at: { x: number; y: number; z: number }, much = 1, floors = 0): void => {
    for (let n = 0; n < Math.round(18 * much) && scraps.length < 90; n++) {
      const [way, fast, linen] = [any(0, Math.PI * 2), any(0.8, 3), n % 2 === 1];
      scraps.push({
        at: [at.x + any(-0.25, 0.25), at.y + any(0.1, 0.45), at.z + any(-0.25, 0.25)], v: [Math.sin(way) * fast, any(2, 4.6), Math.cos(way) * fast], floor: at.y - floors,
        size: linen ? [any(0.12, 0.22), 0.015, any(0.1, 0.2)] : [any(0.08, 0.22), 0.025, any(0.05, 0.12)], color: linen ? LINEN : n % 6 === 0 ? BRASS : LEATHER, t: 0, lasts: any(0.7, 1.3), spin: any(-9, 9),
      });
    }
    burst([at.x, at.y + 0.25, at.z], Math.round(5 * much), BRASS, 3.8, 0.05, 9);
    sound("strike", at, 0.9 * much, 0.75);
    sound("stone", at, 0.6 * much, 0.9);
  };
  const dust = (at: { x: number; y: number; z: number }, count: number, fast = 2): void => burst([at.x, at.y + 0.06, at.z], count, DUST, fast, 0.09, 5);

  return {
    draws: [...CASES.flatMap((_, i) => [`${FLIES}${i}`, `${LIES}${i}`]), LANDS],
    show({ w, k, dt }) {
      for (const one of made) one.clear();
      const mine = w.foes.filter(({ who }) => who === "porter") as Foe<Porter>[];
      for (const foe of mine) {
        const { act, t } = porter.doing(foe, w);
        const { own, passes } = hears.hear(foe, act, t, dt, act === "idle" ? { round: 5.2 } : act === "guard" ? { round: 3.6 } : {});
        const gait = act === "walk" || act === "run" || act === "ram" ? GAITS[act] : null;
        if (gait) {
          const steps = Math.floor((foe.way / gait.long) * 2);
          if (own.steps !== undefined && steps !== own.steps) {
            sound("pursuer-step", foe, act === "walk" ? 0.55 : 0.75, 0.85 + 0.12 * Math.abs(steps % 2));
            if (act !== "walk") dust(foe, 4);
          }
          own.steps = steps;
        }
        if (act === "windup") {
          lane(quick, foe, ramOf(foe.own.cases), RAM.half, smooth(0.15, PORTER.windup, t!));
          if (passes(0.58) || passes(0.76)) dust(foe, 6, 2.4);
        }
        if (act === "rise" && passes(0.86)) {
          dust(foe, 14, 3);
          shake(0.25);
        }
      }
      hears.keep(mine);
      for (const { kind, x, y, z, was, vx, vz, t } of w.bolts) {
        if (!kind.startsWith(FLIES)) continue;
        const at = [was.x + (x - was.x) * k, was.y + (y - was.y) * k, was.z + (z - was.z) * k] as const;
        put(which(kind), ...at, Math.atan2(vx, vz), 0.3 + t * 7.5);
        // Its seam burns while it can hurt.
        for (const n of [1, 2, 3]) quick.box([at[0] - vx * 0.018 * n, at[1] + 0.02 * n, at[2] - vz * 0.018 * n], [0.12 / n, 0.12 / n, 0.12 / n], EMBER, 1.4 / n, [t * 9, t * 5 + n, 0]);
      }
      const now = new Map<number, { x: number; y: number; z: number }>();
      for (const zone of w.zones) {
        if (zone.kind === LANDS) {
          const done = Math.min(1, zone.t / zone.warn);
          quick.hoop([zone.x, zone.y + 0.05, zone.z], LUGGAGE.r, 0.06, EMBER, 0.9 + done, 24);
          quick.hoop([zone.x, zone.y + 0.05, zone.z], Math.max(0.1, LUGGAGE.r * done), 0.09, EMBER, 0.6 + done, 18);
          continue;
        }
        if (!zone.kind.startsWith(LIES)) continue;
        const i = which(zone.kind);
        now.set(zone.id, zone);
        // It comes down on its edge, tips, and stands. Before it goes it rattles.
        const lands = Math.exp(-zone.t * 7) * Math.cos(zone.t * 21);
        const last = zone.lasts - zone.t;
        const rattles = last < 1 ? 0.05 * (1 - last) * Math.sin(zone.t * 60) : 0;
        put(i, zone.x, zone.y + CASES[i]!.hd + 0.06 * Math.abs(lands), zone.z, zone.turn ?? 0, Math.PI / 2 + 0.3 * lands + rattles);
      }
      for (const [id, at] of lay) if (!now.has(id) && w.won === null) spills(at);
      lay = now;
      for (const scrap of scraps) {
        scrap.t += dt;
        scrap.v[1] -= 11 * dt;
        for (const i of [0, 1, 2] as const) scrap.at[i] += scrap.v[i] * dt;
        const lies = scrap.at[1] < scrap.floor + 0.03;
        if (lies) [scrap.at[1], scrap.v, scrap.spin] = [scrap.floor + 0.03, [0, 0, 0], 0];
        const left = 1 - smooth(0.7, 1, scrap.t / scrap.lasts);
        const turn = scrap.t * scrap.spin;
        quick.box(scrap.at, [scrap.size[0] * left, scrap.size[1], scrap.size[2] * left], scrap.color, 0.75, [lies ? 0 : turn, scrap.t * 2, lies ? 0 : turn * 0.7]);
      }
      for (let i = scraps.length - 1; i >= 0; i--) if (scraps[i]!.t >= scraps[i]!.lasts) scraps.splice(i, 1);
      for (const one of made) one.show();
    },
    happen(event) {
      if (event.kind === "bolt" && event.bolt.startsWith(FLIES)) {
        if (event.what === "thrown") return true;
        if (event.what === "broken") spills(event, 1.3, 1.2);
        else {
          sound("pursuer-slam", event, 0.9, 1.15);
          sound("strike", event, 0.9, 0.7);
          dust(event, 14, 3);
          shake(0.25);
        }
        return true;
      }
      if (event.kind === "zone" && event.zone === LANDS) return true;
      if (event.kind !== "own" || !event.what.startsWith("porter-")) return undefined;
      switch (event.what) {
        case "porter-clang":
          sound("stone", event, 0.7, 0.7);
          burst([event.x, event.y, event.z], 4, LEATHER, 2, 0.05, 8);
          break;
        case "porter-rams":
          sound("pursuer-slam", event, 1.2, 1);
          shake(0.5);
          break;
        case "porter-trips": case "porter-crashes":
          sound("pursuer-slam", event, 1.2, 0.85);
          sound("boss-snap", event, 0.7, 0.8);
          dust(event, 16, 3.4);
          shake(0.5);
          break;
        case "porter-topples":
          sound("boss-snap", event, 1.1, 1.1);
          sound("weak", event, 1, 0.8);
          burst([event.x, event.y - 0.7, event.z], 14, hex("#ffb02e"), 3.2, 0.05, 6);
          break;
        case "porter-buried":
          dust(event, 26, 4);
          burst([event.x, event.y, event.z], 14, LEATHER, 3.4, 0.09, 9);
          shake(0.7);
          break;
        case "porter-rages":
          for (const [x, z] of [[0.9, 0], [-0.9, 0.3], [0, 1]] as const) spills({ x: event.x + x, y: event.y, z: event.z + z }, 1.1, 0.8);
          sound("sleeper-cry", event, 0.8, 0.6);
          shake(0.4);
      }
      return true;
    },
  };
};
