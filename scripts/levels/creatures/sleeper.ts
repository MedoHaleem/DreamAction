import type { BossOwn } from "../../../src/levels/boss";
import type { Foe } from "../../../src/levels/world";
import { type Act, type Creature, type Moment, type Part, type Rig, smooth, through } from "../../arena/creatures/rig";
import { finished } from "./finish";
import { bedding, canopy } from "./sleeper-cloth";
import { bedBones, frame, stilts } from "./sleeper-iron";
import { limbs, revealed, underBones } from "./sleeper-under";
import { SIDES, TURN } from "./terror-kit";

/** A single actor in the fight; the two independently drawable shells also serve the workshop and the empty grate. */
const shared = {
  idle: { seconds: 8, loops: true }, walk: { seconds: 1, loops: true }, rise: { seconds: 1.2, loops: false },
  stagger: { seconds: 1.6, loops: false }, death: { seconds: 1.4, loops: false },
};
const kept = {
  stomp: { seconds: 2.62, loops: false }, gasp: { seconds: 2.95, loops: false }, slats: { seconds: 2.25, loops: false },
  gallop: { seconds: 4.08, loops: false }, breaks: { seconds: 1.3, loops: false },
};
const free: Record<string, Act> = {
  shows: { seconds: 1.4, loops: false }, pounce: { seconds: 3.87, loops: false }, scissor: { seconds: 3.17, loops: false },
  spit: { seconds: 2.27, loops: false }, lullaby: { seconds: 3.7, loops: false },
};

function breath(time: number): number {
  const t = time % 8;
  return smooth(0, 4, t) - smooth(5, 8, t);
}

function step(moment: Moment, diagonal: number, stride: number): [number, number] {
  const k = ((moment.trod ?? moment.way) / stride + (diagonal > 0 ? 0.5 : 0)) % 1;
  return [stride * (0.25 - k + smooth(0.5, 1, k)), k > 0.5 ? Math.sin((k - 0.5) * TURN) : 0];
}

function poseBed(rig: Rig, act: string, t: number, m: Moment): void {
  const air = breath(m.time);
  const down = act === "breaks" ? smooth(0, 1.3, t) : act === "death" ? smooth(0, 1, t) : 0;
  const heave = act === "stomp" ? through([[0, 0], [0.35, -0.16], [0.72, 1], [1.05, 1], [1.17, -0.21], [2.62, 0]], t) : 0;
  const draw = act === "gasp" ? smooth(0, 0.75, t) - smooth(1.2, 1.35, t) : 0;
  const ram = act === "gallop" ? smooth(0, 0.75, t) - smooth(2.23, 3.45, t) : 0;
  const fan = act === "slats" ? smooth(0, 0.65, t) - smooth(1, 1.1, t) : 0;
  const open = act === "stagger" ? smooth(0, 0.15, t) - smooth(1.28, 1.6, t) : act === "gasp" ? smooth(1.2, 1.35, t) - smooth(2.4, 2.95, t) : 0;
  const sink = 0.23 * open + 0.18 * draw + (act === "rise" ? 0.6 * (1 - smooth(0, 1.2, t)) : 0);
  rig.move("bed", 0, -sink - 1.28 * down, 0).turn("bed", -0.27 * heave + 0.17 * ram + 0.1 * down);
  rig.turn("arch", -0.61 * fan).turn("heart", 0.037 * Math.sin(m.time * 2.4));
  rig.size("linen", 1, (1 + 0.12 * air - 0.56 * draw) * (1 - 0.95 * down), 1);
  const broken = m.broken?.length ?? 0;
  for (const s of SIDES) rig.turn(`bars${s}`, 0, s * (0.84 * open + broken * 0.13));
  for (const { s, d, upper, lower, foot, knee } of stilts) {
    const [ahead, lift] = act === "walk" || act === "gallop" ? step(m, d * s, 1.44) : [0, 0];
    rig.turn(`drape${upper}`, 0.06 * Math.sin(m.time * 2 + s) + 0.59 * draw, 0, s * (0.1 * air + 0.49 * heave));
    const high = Math.max(0, d > 0 ? heave * 1.02 : ram * 0.67);
    rig.reach(upper, lower, foot, [foot[0] + s * (0.32 * draw + 0.47 * down), foot[1] + 0.26 * lift + high, foot[2] + ahead + d * down * 0.34], knee);
    rig.turns[rig.at(`sole${lower}`)]!.setFromRotationMatrix(rig.world(lower)).invert();
  }
}

function poseUnder(rig: Rig, act: string, t: number, m: Moment): void {
  const clock = Math.floor(t * 10) / 10;
  const reveal = act === "shows" || act === "rise" ? 1 - smooth(0.1, 1.1, clock) : 0;
  const leap = act === "pounce" ? smooth(1.04, 1.4, clock) - smooth(2.18, 2.32, t) : 0;
  const song = act === "lullaby" ? smooth(0, 0.85, t) - smooth(2, 2.82, t) : 0;
  const cut = act === "scissor" ? smooth(0, 0.5, clock) - smooth(0.8, 0.9, t) : 0;
  const thrust = act === "scissor" && (m.broken?.length ?? 0) < 2 ? smooth(1.56, 1.72, t) - smooth(1.82, 2.48, t) : 0;
  const flat = act === "spit" ? smooth(0, 0.6, t) - smooth(1.07, 1.95, t) : 0;
  const slump = act === "death" ? smooth(0, 0.88, t) : act === "stagger" ? smooth(0, 0.18, t) - smooth(1.2, 1.6, t) : 0;
  const low = 0.52 * reveal + 0.34 * leap + 0.68 * flat + 0.39 * slump;
  const air = breath(m.time);
  rig.move("under", 0, -low + 0.226 * song, -0.32 * song).turn("under", -0.8 * song);
  rig.size("bellows", 1 + 0.13 * leap, 1 - 0.08 * (1 - air) - 0.36 * flat, 1);
  rig.turn("throat", -0.17 * air * (1 - song) - 0.83 * flat - 0.41 * slump - 1.68 * song, 0.16 * Math.sin(clock * 2.3) * (1 - song));
  rig.turn("mask", 0.07 * Math.sin(clock * 2.1) + 2.48 * song, 0, Math.PI * (reveal + cut) + 0.11 * Math.sin(clock * 3.1));
  rig.turn("lamp", 0.14 * Math.sin(m.time * 2), 0, 0.52 * slump).turn("tails", 0.24 * Math.sin(clock * 3));
  for (const { s, fore, upper, lower, paw, foot, joint } of limbs) {
    const [ahead, lift] = act === "walk" ? step(m, fore ? s : -s, 1.6) : [0, 0];
    const cross = fore ? cut : 0;
    const jab = fore && s === 1 ? thrust : 0;
    const targetX = foot[0] + s * (0.3 * leap + 0.29 * flat - 1.27 * cross - 0.58 * jab);
    const targetY = foot[1] + 0.25 * lift + (fore ? 1.59 * song : 0) + 2.22 * cross + 1.08 * jab;
    const targetZ = foot[2] + ahead + 0.88 * jab - cross * (1.05 + s * 0.18);
    // The haunch unfolds first to let the rear legs support the raised chest.
    if (!fore) rig.turn(`haunch${s}`, 0.8 * song, 0, -s * 0.84 * song);
    rig.reach(upper, lower, foot, [targetX, targetY, targetZ], [joint[0] + s * (0.4 * leap + 0.56 * cross), joint[1] + cross * 1.62, joint[2]]);
    rig.turns[rig.at(paw)]!.setFromRotationMatrix(rig.world(lower)).invert();
  }
}

function glow(act: string, t: number, m: Moment) {
  const flare = act === "shows" ? smooth(0.1, 0.36, t) - smooth(0.36, 1.3, t) : act === "stagger" ? 0.88 : 0;
  return { weak: 1.08 + 0.17 * breath(m.time) + flare, threat: 0, gone: act === "death" ? smooth(0.38, 1.4, t) : 0 };
}

export const keptBed = finished({
  name: "sleeper", height: 4.8, shadow: 1.95, bones: bedBones, acts: { ...shared, ...kept },
  parts() {
    const list: Part[] = [];
    frame(list);
    canopy(list);
    bedding(list);
    return list;
  }, pose: poseBed, glow,
}, { crease: 53, melt: 0.32, wear: 0.37, grain: 0.12, rim: 0.28 });
export const whatSleptUnder = finished({
  name: "sleeper-under", height: 2.7, shadow: 1.29, bones: underBones, acts: { ...shared, ...free },
  parts() {
    const list: Part[] = [];
    revealed(list);
    return list;
  }, pose: poseUnder, glow,
}, { crease: (bone) => bone === "bellows" ? 42 : 67, hollow: 0.72, grain: 0.11, rim: 0.35 });

export const tells = (foe: Foe): number => (foe.own as BossOwn).form;
export const loose = /^(post|stilt|sole|drape|arm|leg|haunch|splint|digits|tails|piece-)/;
export const creature: Creature = {
  name: "sleeper", height: 4.8, shadow: 1.75, rim: 0.32, bones: [...bedBones, ...underBones],
  parts: () => [...keptBed.parts(), ...whatSleptUnder.parts()], acts: { ...shared, ...kept, ...free }, glow,
  blend: (act, before) => act === "shows" || before === "breaks" ? 0 : 0.12,
  pose(rig, act, t, moment) {
    if (act in free || moment.own === 1 && act !== "breaks") {
      rig.move("bed", 0, 0.16, 0.1).size("bed", 0.0001);
      poseUnder(rig, act, t, moment);
    } else {
      poseBed(rig, act, t, moment);
      // Fold the inner body into the ticking. The relief on the cloth is visible instead of the buckles.
      const [x, y, z] = rig.point("linen", [0, 1.93, -0.22]);
      const fold = act === "breaks" ? 1 - 0.999 * smooth(0, 0.57, t) : 1;
      rig.move("under", x, y - 1.8, z).size("under", 0.49 * fold, 0.068 * fold, 0.76 * fold);
      rig.turn("throat", -0.42).turn("mask", 0, 0, 0.36);
      for (const { s, upper, lower } of limbs) rig.turn(upper, 0, 0, -s * 0.44).turn(lower, 0, 0, -s * 0.9);
    }
  },
};
