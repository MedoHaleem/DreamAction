import type { V3 } from "../../../src/arena/banisher";
import { hasPiece } from "../../../src/levels/boss";
import type { StokerOwn } from "../../../src/levels/foes/stoker";
import { GOVERNORS, type Governor, hookAngleAt, UNCOUPLED_REACH, UNCOUPLED_TIMES } from "../../../src/levels/foes/stoker-second";
import { ahead, type Foe } from "../../../src/levels/world";
import type { MoverHandle } from "../../arena/vfx/pool";
import { Rig, smooth } from "../../arena/creatures/rig";
import type { Kit } from "../things";
import { bursts, burns, lot, spread, type StokerFire } from "./stoker-fire";
import { poseUncoupled, STOKER_SECOND_BONES } from "./stoker-second";
import { JOINTS } from "./stoker-second-kit";

/** The fire, steam and sounds of the Stoker's second form, "The Uncoupled Engine". Whatever burns on it hangs on its bones, so that it goes along with every blow. */

type Stands = Pick<Foe, "x" | "y" | "z" | "heading">;
type Places = Record<"core" | "stackL" | "stackR" | "flail" | "footL" | "footR" | Governor, V3>;
const TOPS = ["stackL", "stackR"] as const;
const FEET = ["footL", "footR"] as const;
/** How far in from the reach of the hook its three streaks run, and how high. */
const STREAKS = [[0.15, 1.62], [0.75, 1.45], [1.4, 1.8]] as const;
/** The seconds of its death that are seen: its core tears open, it falls, its fire goes out. */
export const DIES = { tears: 1.13, falls: 2.9, out: 3.35 } as const;

export interface Engine {
  /** One picture of it, `t` seconds into an act; `now` tells whether a second of the act has just gone by. */
  show(foe: Foe<StokerOwn>, act: string, t: number, now: (second: number) => boolean, dream: number, dt: number): void;
  /** One of its blows lands at `at`. */
  blow(attack: string, at: V3): void;
  /** A governor orb breaks. */
  pops(at: V3): void;
  dies(at: Stands, id: number, t: number, now: (second: number) => boolean, dream: number, dt: number): void;
}

export function createEngine(kit: Kit, fire: StokerFire): Engine {
  const { flame, jet, core, spark, steam, smoke, blast, ribbons } = fire;
  const rig = new Rig(STOKER_SECOND_BONES);
  /** What its weapons draw through the air, for each of them. */
  const drawn = new Map<string, MoverHandle>();

  const placesOf = (foe: Stands, act: string, t: number, dream: number, id: number, moved: Pick<Foe, "way" | "pace">): Places => {
    rig.reset();
    poseUncoupled(rig, act, t, { act, t, time: dream, seed: id, way: moved.way, speed: moved.pace });
    const at = (bone: string, [px, py, pz]: readonly [number, number, number], up = 0): V3 => {
      const [x, y, z] = rig.point(bone, [px, py + up, pz]);
      const p = ahead(foe, z, x, y);
      return [p.x, p.y, p.z];
    };
    return {
      core: at("u_core", [0, 2.74, 0.3]), stackL: at("u_stackL", JOINTS.stackL, 0.5), stackR: at("u_stackR", JOINTS.stackR, 0.5), flail: at("u_flailHead", JOINTS.flailHead),
      footL: at("u_footL", [JOINTS.footL[0], 0.08, -0.1]), footR: at("u_footR", [JOINTS.footR[0], 0.08, -0.1]),
      "governor-left": at("u_chest", JOINTS.govL), "governor-right": at("u_chest", JOINTS.govR),
    };
  };
  const ribbon = (name: string, at: V3): void => {
    const own = drawn.get(name);
    if (own?.active) own.move(at);
    else drawn.set(name, ribbons.acquire(at));
  };
  const letGo = (name: string): void => {
    drawn.get(name)?.release();
    drawn.delete(name);
  };
  const plume = (at: V3, much: number, dark: number): void => {
    const [speed, lasts, size]: [V3, number, number] = [[spread(0.4), (1.6 + Math.random()) * much, spread(0.4)], 0.9 + Math.random() * 0.6, 0.9 + Math.random() * 0.5];
    (Math.random() < dark ? smoke : steam).add(at, speed, lasts, size, Math.random() * 6);
  };
  /** Steam that shoots out over a floor, all round. */
  const skirt = (at: V3, count: number, fast: number, size: number): void => {
    for (let i = 0; i < count; i++) {
      const a = ((i + Math.random()) / count) * Math.PI * 2;
      steam.add([at[0] + Math.sin(a) * 0.4, at[1] + 0.25, at[2] + Math.cos(a) * 0.4], [Math.sin(a) * fast, 0.4 + Math.random(), Math.cos(a) * fast], 0.5 + Math.random() * 0.4, size * (0.8 + Math.random() * 0.5), Math.random() * 6);
    }
  };
  /** Something heavy comes down: a ring over the floor, a stand of fire that shoots up, smoke that stays. */
  const crash = (at: V3, r: number, count: number): void => {
    blast.add([at[0], at[1] + 0.12, at[2]], [0, 0, 0], 0.42, r * 3);
    bursts(fire, [at[0], at[1] + 0.25, at[2]], r, count, 0.5);
    for (let i = 0; i < count / 2; i++) {
      const [a, far] = [Math.random() * Math.PI * 2, r * Math.sqrt(Math.random()) * 0.8];
      const size = r * (0.9 - 0.45 * (far / r)) * (0.8 + Math.random() * 0.4);
      flame.add([at[0] + Math.sin(a) * far, at[1] + size * 0.35, at[2] + Math.cos(a) * far], [Math.sin(a) * 1.2, 2.4 + Math.random() * 2.4, Math.cos(a) * 1.2], 0.34 + Math.random() * 0.26, size, spread(0.3));
    }
    for (let i = 0; i < 6; i++) smoke.add([at[0] + spread(r * 0.6), at[1] + 0.4, at[2] + spread(r * 0.6)], [spread(1.6), 1.6 + Math.random(), spread(1.6)], 0.9 + Math.random() * 0.6, r * (0.7 + Math.random() * 0.4), Math.random() * 6, 0.8);
  };

  return {
    show(foe, act, t, now, dream, dt) {
      const p = placesOf(foe, act, t, dream, foe.id, foe);
      const busy = act === "meltdownVent" || act === "railCharge" || act === "cinderBarrage" || act === "uncoupled-stagger" ? 2.2 : 1;
      const rolls = act === "railCharge" && t > UNCOUPLED_TIMES.railCharge.goes && t < UNCOUPLED_TIMES.railCharge.sticks;
      const back = [-Math.sin(foe.heading), -Math.cos(foe.heading)] as const;

      // Both chimneys smoke and spit; with the pressure up they burn.
      for (const top of TOPS) {
        for (let i = lot(4 * busy, dt); i > 0; i--) plume(p[top], busy, 0.65);
        for (let i = lot(2.5 * busy, dt); i > 0; i--) spark.add(p[top], [spread(1), 2.4 + Math.random() * 2, spread(1)], 0.5 + Math.random() * 0.4, 0.07);
        if (busy > 1) burns(fire, p[top], 0.55, 0.2, dt);
      }
      // Its heart is an open fire. Small, so that whoever aims at it still sees it.
      for (let i = lot(9 * busy, dt); i > 0; i--) {
        flame.add([p.core[0] + spread(0.16), p.core[1] + spread(0.22), p.core[2] + spread(0.16)], [back[0] * (rolls ? 5 : 0.4), 1.1 + Math.random() * 0.8, back[1] * (rolls ? 5 : 0.4)], 0.26 + Math.random() * 0.16, 0.34 + 0.12 * busy * Math.random(), spread(0.35), 0.8);
      }
      // Where a governor orb was, its pipe blows off.
      for (const name of Object.keys(GOVERNORS) as Governor[]) {
        if (hasPiece(foe, name)) continue;
        const side = name === "governor-left" ? 1 : -1;
        const out = [Math.cos(foe.heading) * side, -Math.sin(foe.heading) * side] as const;
        for (let i = lot(9, dt); i > 0; i--) steam.add(p[name], [out[0] * 3.6 + spread(0.5), 1.8 + Math.random(), out[1] * 3.6 + spread(0.5)], 0.45 + Math.random() * 0.25, 0.55, Math.random() * 6, 0.8);
      }

      const swings = UNCOUPLED_TIMES.hookSweep;
      if (act === "hookSweep" && t >= swings.sweep && t < swings.ends) {
        // It burns where the hook hurts: along the arc that the rules sweep, out to its reach.
        const [head, tail] = [hookAngleAt(t), hookAngleAt(Math.max(swings.sweep, t - Math.max(dt, 1 / 60)))];
        const on = (angle: number, r: number, up: number): V3 => {
          const one = ahead(foe, Math.cos(angle) * r, Math.sin(angle) * r, up);
          return [one.x, one.y, one.z];
        };
        STREAKS.forEach(([inside, up], i) => ribbon(`${foe.id} hook ${i}`, on(head, UNCOUPLED_REACH.hook.far - inside, up)));
        const along = [Math.cos(foe.heading + head), -Math.sin(foe.heading + head)] as const;
        for (let i = 4 + Math.ceil(Math.abs(head - tail) * 26); i > 0; i--) {
          const at = on(tail + (head - tail) * Math.random(), UNCOUPLED_REACH.hook.far - 1.9 * Math.random() ** 1.6, 1.5 + spread(0.22));
          jet.add(at, [along[0] * 3, 0.5, along[1] * 3], 0.16 + Math.random() * 0.16, 0.5 + Math.random() * 0.35, Math.random() * 6, 0.85);
          if (i % 2) spark.add(at, [along[0] * (5 + Math.random() * 5), spread(1.6) + 1, along[1] * (5 + Math.random() * 5)], 0.3 + Math.random() * 0.3, 0.09);
        }
      } else STREAKS.forEach((_, i) => letGo(`${foe.id} hook ${i}`));

      const whips = UNCOUPLED_TIMES.flailWhip;
      if (act === "flailWhip" && t > 0.3 && t < whips.lands + 0.1) {
        // The coupling glows hotter the higher it swings.
        const hot = smooth(0.3, whips.lands, t);
        ribbon(`${foe.id} flail`, p.flail);
        for (let i = lot(24 + 50 * hot, dt); i > 0; i--) jet.add([p.flail[0] + spread(0.12), p.flail[1] + spread(0.12), p.flail[2] + spread(0.12)], [spread(0.5), 0.8, spread(0.5)], 0.2 + Math.random() * 0.14, 0.45 + 0.35 * hot, Math.random() * 6);
        for (let i = lot(30 * hot, dt); i > 0; i--) spark.add(p.flail, [spread(2.4), spread(1.5), spread(2.4)], 0.4, 0.08);
      } else letGo(`${foe.id} flail`);

      if (act === "pistonVault") {
        const { jumps, lands } = UNCOUPLED_TIMES.pistonVault;
        if (t < jumps) for (const foot of FEET) for (let i = lot(16 * (t / jumps), dt); i > 0; i--) steam.add(p[foot], [spread(2.6), 0.6, spread(2.6)], 0.4, 0.5, Math.random() * 6, 0.7);
        if (now(jumps)) {
          kit.sound("boss-rise", foe, 1.6, 1.05);
          skirt([foe.x, foe.y, foe.z], 22, 8.5, 1.3);
          bursts(fire, [foe.x, foe.y + 0.3, foe.z], 1.1, 14, 0.3);
          kit.shake(0.55);
        }
        // It rides up on two jets of fire.
        if (t > jumps && t < lands) for (const foot of FEET) {
          for (let i = lot(70, dt); i > 0; i--) jet.add([p[foot][0] + spread(0.1), p[foot][1], p[foot][2] + spread(0.1)], [spread(0.7), -3.4 - Math.random() * 2, spread(0.7)], 0.2 + Math.random() * 0.16, 0.6 + Math.random() * 0.3, Math.random() * 6);
          for (let i = lot(12, dt); i > 0; i--) smoke.add(p[foot], [spread(0.5), -0.6, spread(0.5)], 0.7, 0.8, Math.random() * 6, 0.7);
        }
      } else if (act === "railCharge") {
        const { goes, sticks } = UNCOUPLED_TIMES.railCharge;
        // The wheels spin on the spot first.
        const spins = t < goes ? smooth(0.35, goes, t) * 0.6 : t < sticks ? 1 : 0;
        for (const foot of FEET) {
          for (let i = lot(80 * spins, dt); i > 0; i--) spark.add([p[foot][0], foe.y + 0.1, p[foot][2]], [back[0] * (5 + Math.random() * 6) + spread(1.4), 1.6 + Math.random() * 3.4, back[1] * (5 + Math.random() * 6) + spread(1.4)], 0.35 + Math.random() * 0.35, 0.1);
          for (let i = lot(34 * spins, dt); i > 0; i--) flame.add([p[foot][0] + spread(0.15), foe.y + 0.24, p[foot][2] + spread(0.15)], [back[0] * 1.6, 0.9 + Math.random(), back[1] * 1.6], 0.24 + Math.random() * 0.2, 0.5 + Math.random() * 0.35, spread(0.4));
          for (let i = lot(12 * spins, dt); i > 0; i--) smoke.add([p[foot][0], foe.y + 0.3, p[foot][2]], [back[0] * 2, 1, back[1] * 2], 0.7 + Math.random() * 0.4, 0.9, Math.random() * 6, 0.6);
        }
        if (now(goes)) {
          kit.sound("pursuer-charge", foe, 1.9, 0.85);
          skirt([foe.x, foe.y, foe.z], 12, 6, 1.1);
        }
        if (now(sticks)) kit.sound("stone", foe, 1.6, 0.65);
      } else if (act === "cinderBarrage") {
        for (const [i, salvo] of UNCOUPLED_TIMES.cinderBarrage.salvos.entries()) {
          // The chimney that shoots next swells with light.
          const near = t < salvo ? smooth(salvo - 0.5, salvo, t) : 0;
          for (let n = lot(18 * near, dt); n > 0; n--) core.add(p[TOPS[i]!], [0, 0.6, 0], 0.22, 0.6 + 0.9 * near);
        }
      } else if (act === "meltdownVent") {
        const { bursts: goes, second } = UNCOUPLED_TIMES.meltdownVent;
        if (now(0.25)) kit.sound("windup", foe, 1.6, 0.55);
        if (t < goes) {
          // It draws in all the heat around it.
          const near = smooth(0.1, goes, t);
          for (let i = lot(30 + 70 * near, dt); i > 0; i--) {
            const [a, up, far, lasts] = [Math.random() * Math.PI * 2, spread(1.3), 1.5 + Math.random() * 1.3, 0.24 + Math.random() * 0.14];
            const way: V3 = [Math.sin(a) * far, up, Math.cos(a) * far];
            const from: V3 = [p.core[0] + way[0], p.core[1] + way[1], p.core[2] + way[2]];
            const speed: V3 = [-way[0] / lasts, -way[1] / lasts, -way[2] / lasts];
            if (i % 3) spark.add(from, speed, lasts, 0.08);
            else jet.add(from, speed, lasts, 0.4, Math.random() * 6, 0.7);
          }
          for (let i = lot(16, dt); i > 0; i--) core.add(p.core, [0, 0, 0], 0.2, 0.7 + 1.1 * near, 0, 0.8);
        }
        // With both orbs left it goes off a second time.
        if (now(second) && Object.keys(GOVERNORS).every((name) => hasPiece(foe, name))) {
          blast.add([foe.x, foe.y + 0.2, foe.z], [0, 0, 0], 0.45, 9);
          bursts(fire, p.core, 1.6, 18, 0.1);
        }
      } else if (act === "uncoupled-stagger") {
        if (now(0.08)) {
          kit.sound("boss-land", foe, 1.6, 0.75);
          bursts(fire, p.core, 1.1, 20);
        }
        if (t < 2.3) for (let i = lot(16, dt); i > 0; i--) steam.add(p.core, [spread(1.4) - back[0] * 2, 1.4, spread(1.4) - back[1] * 2], 0.6 + Math.random() * 0.4, 0.8, Math.random() * 6, 0.7);
      } else if (act === "shows" && now(0.4)) {
        bursts(fire, p.core, 1.5, 26);
        skirt([foe.x, foe.y, foe.z], 16, 7, 1.2);
      }
    },

    blow(attack, at) {
      switch (attack) {
        case "hookSweep":
          return bursts(fire, at, 0.8, 10);
        case "flailWhip":
          return crash(at, UNCOUPLED_REACH.flail.r, 26);
        case "pistonVault":
          skirt(at, 20, 8, 1.4);
          return crash(at, UNCOUPLED_REACH.vault.r, 34);
        case "railCharge":
          return crash(at, 1.5, 24);
        case "cinderBarrage":
          core.add(at, [0, 0, 0], 0.22, 2.4);
          for (let i = 0; i < 16; i++) jet.add([at[0] + spread(0.15), at[1], at[2] + spread(0.15)], [spread(1.6), 5 + Math.random() * 5, spread(1.6)], 0.2 + Math.random() * 0.2, 0.7 + Math.random() * 0.4, Math.random() * 6);
          for (let i = 0; i < 14; i++) spark.add(at, [spread(3), 5 + Math.random() * 4, spread(3)], 0.5 + Math.random() * 0.4, 0.1);
          for (let i = 0; i < 5; i++) smoke.add(at, [spread(1.4), 2.6 + Math.random(), spread(1.4)], 1 + Math.random() * 0.5, 1.3, Math.random() * 6);
          return;
        case "meltdownVent": {
          blast.add([at[0], at[1] - 2.35, at[2]], [0, 0, 0], 0.5, 10);
          bursts(fire, at, 2.6, 46, 0);
          skirt([at[0], at[1] - 2.5, at[2]], 26, 11, 1.7);
          for (let i = 0; i < 8; i++) smoke.add([at[0] + spread(0.7), at[1] + spread(0.6), at[2] + spread(0.7)], [spread(2.4), 2 + Math.random(), spread(2.4)], 1.1 + Math.random() * 0.5, 1.9, Math.random() * 6, 0.8);
        }
      }
    },

    pops(at) {
      bursts(fire, at, 1, 26, 0.4);
      for (let i = 0; i < 12; i++) steam.add(at, [spread(4.5), 2 + Math.random() * 2.4, spread(4.5)], 0.6 + Math.random() * 0.4, 0.95, Math.random() * 6);
    },

    dies(one, id, t, now, dream, dt) {
      for (const name of drawn.keys()) letGo(name);
      const p = placesOf(one, "uncoupled-death", Math.min(t, UNCOUPLED_TIMES.death - 0.01), dream, id, { way: 0, pace: { ahead: 0, left: 0 } });
      const left = 1 - smooth(DIES.tears + 0.4, DIES.out, t);
      if (t < DIES.tears) {
        // The pressure looks for a way out.
        for (const at of [p["governor-left"], p["governor-right"], p.stackL, p.stackR]) for (let i = lot(16 * (0.4 + t), dt); i > 0; i--) steam.add(at, [spread(4), 1.5 + Math.random() * 2, spread(4)], 0.5, 0.7, Math.random() * 6, 0.8);
        for (let i = lot(60, dt); i > 0; i--) spark.add(p.core, [spread(4), 1 + spread(3), spread(4)], 0.4, 0.09);
      }
      if (now(DIES.tears)) {
        bursts(fire, p.core, 2.4, 52, 0.2);
        for (const top of TOPS) bursts(fire, p[top], 1.1, 12, 1);
        for (let i = 0; i < 12; i++) smoke.add(p.core, [spread(4), 2 + spread(1.5), spread(4)], 1.1 + Math.random() * 0.7, 1.7, Math.random() * 6);
      }
      if (left > 0.02) burns(fire, p.core, 0.35 + 0.7 * left * smooth(0, DIES.tears, t), 0.6, dt);
      if (now(DIES.falls)) {
        skirt([p.core[0], one.y, p.core[2]], 18, 5.5, 1.4);
        bursts(fire, [p.core[0], one.y + 0.4, p.core[2]], 1.2, 24, 0.5);
      }
      if (now(DIES.out)) for (let i = 0; i < 10; i++) smoke.add(p.core, [spread(1.4), 1.3 + Math.random(), spread(1.4)], 1.2 + Math.random() * 0.6, 1.2, Math.random() * 6);
      if (t > DIES.tears) for (const at of [p.core, p.stackL]) for (let i = lot(9 * (0.35 + left), dt); i > 0; i--) smoke.add(at, [spread(0.6), 1.5, spread(0.6)], 1 + Math.random() * 0.5, 1.1, Math.random() * 6, 0.9);
    },
  };
}
